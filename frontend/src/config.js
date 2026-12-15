
const productionApi =
    'https://a7ur6lr3t1.execute-api.us-east-2.amazonaws.com';

export const API_BASE = import.meta.env.DEV
    ? ''
    : productionApi;
