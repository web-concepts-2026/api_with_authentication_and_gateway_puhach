import { createHmac, timingSafeEqual } from 'node:crypto';
// дві функції перша створює підпис друга їх порівнює

const toBase64Url = (str) => Buffer.from(str).toString('base64url');
// перетворює текст у безпечний для URL і заголовків формат

function makeSignature(data, secret) {
    return createHmac('sha256', secret).update(data).digest();
}
// фун-ція бере дані і секретний ключ сервера,
// перемішує їх за криптографічним алгоритмом і видає набір байтів.





// створює JWT токен header.payload.signature
export function signToken(payload, secret) {
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = toBase64Url(JSON.stringify(payload));
    const signature = makeSignature(`${header}.${body}`, secret).toString('base64url');
    return `${header}.${body}.${signature}`;
}

// перевіряє токен і повертає результат перевірки
export function verifyToken(token, secret, nowInSeconds) {
    if (typeof token !== 'string') return { ok: false, error: 'Malformed token' };

    const parts = token.split('.');
    if (parts.length !== 3) return { ok: false, error: 'Malformed token' };

    const [header, body, signature] = parts;

    const expected = makeSignature(`${header}.${body}`, secret);
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
        return { ok: false, error: 'Invalid signature' };
    }

    let payload;
    try {
        payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    } catch {
        return { ok: false, error: 'Malformed token' };
    }


// перевірка часу дії токена
    if (typeof payload.exp !== 'number' || payload.exp <= nowInSeconds) {
        return { ok: false, error: 'Token expired' };
    }

    return { ok: true, payload };
}