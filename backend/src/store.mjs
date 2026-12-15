import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
export function localStore(file) { let data = {}; try {
    data = JSON.parse(readFileSync(file, 'utf8'));
}
catch (e) {
    if (e.code !== 'ENOENT')
        throw e;
} const key = (pk, sk) => JSON.stringify([pk, sk]); const save = () => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2), { mode: 0o600 }); renameSync(`${file}.tmp`, file); }; return { async get(pk, sk) { return data[key(pk, sk)]; }, async put(item, unique = false) { const k = key(item.pk, item.sk); if (unique && data[k])
        return false; data[k] = item; save(); return true; }, async list(pk) { return Object.values(data).filter(x => x.pk === pk); }, async remove(pk, sk) { delete data[key(pk, sk)]; save(); }, async batch(items) { for (const item of items)
        data[key(item.pk, item.sk)] = item; save(); }, async rate(pk, sk, limit, ttl) { const k = key(pk, sk); const old = data[k]; const count = (old?.ttl > Math.floor(Date.now() / 1000) ? old.count : 0) + 1; data[k] = { pk, sk, count, ttl }; save(); return count <= limit; } }; }
export async function dynamoStore(table) { const { DynamoDBClient } = await import('@aws-sdk/client-dynamodb'); const { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, DeleteCommand, TransactWriteCommand, UpdateCommand } = await import('@aws-sdk/lib-dynamodb'); const db = DynamoDBDocumentClient.from(new DynamoDBClient({})); return { async get(pk, sk) { return (await db.send(new GetCommand({ TableName: table, Key: { pk, sk }, ConsistentRead: true }))).Item; }, async put(item, unique = false) { try {
        await db.send(new PutCommand({ TableName: table, Item: item, ...(unique ? { ConditionExpression: 'attribute_not_exists(pk)' } : {}) }));
        return true;
    }
    catch (e) {
        if (e.name === 'ConditionalCheckFailedException')
            return false;
        throw e;
    } }, async list(pk) { let all = [], last; do {
        const page = await db.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': pk }, ConsistentRead: true, ExclusiveStartKey: last }));
        all.push(...(page.Items || []));
        last = page.LastEvaluatedKey;
    } while (last); return all; }, async remove(pk, sk) { await db.send(new DeleteCommand({ TableName: table, Key: { pk, sk } })); }, async batch(items) { await db.send(new TransactWriteCommand({ TransactItems: items.map(Item => ({ Put: { TableName: table, Item, ConditionExpression: 'attribute_not_exists(pk)' } })) })); }, async rate(pk, sk, limit, ttl) { const r = await db.send(new UpdateCommand({ TableName: table, Key: { pk, sk }, UpdateExpression: 'SET #ttl = :ttl ADD #count :one', ExpressionAttributeNames: { '#ttl': 'ttl', '#count': 'count' }, ExpressionAttributeValues: { ':ttl': ttl, ':one': 1 }, ReturnValues: 'UPDATED_NEW' })); return r.Attributes.count <= limit; } }; }
