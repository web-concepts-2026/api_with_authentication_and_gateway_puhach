import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { signToken, verifyToken } from './jwt.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Визначаємо точний шлях до папки src, щоб сервер завжди міг знайти папку public

export function buildApp() {
    const app = Fastify();

    //щоб коли хтось заходив выдкривалися файли з папки паблік
    app.register(fastifyStatic, {
        root: path.join(__dirname, '..','public'),
    });


    // авторизація, створ. місце куди браузер надсилає пост запит з логом і паролем
    app.post('/auth', async (request, reply) => {
        const body = request.body || {};

        if (
            body.login !== process.env.AUTH_LOGIN ||
            body.password !== process.env.AUTH_PASSWORD  //звіряємо надіслані з тими що в .env
        ) {
            return reply.code(401).send({ error: 'Wrong login or password' });
        }

        const now = Math.floor(Date.now() / 1000);
        const payload = { //начинка токена
            login: body.login, //хто увійшов
            iat: now, //коли
            exp: now + 15 * 60, // 15 хвилин, і коли закінчиться дія
        };
        const token = signToken(payload, process.env.JWT_SECRET);

        return { token: token }; //відправляємо готовий токен у форматі json
    });


    app.register(
        async function (api) {
            // Окрема секція для захищених маршрутів: хук перевірки токена діятиме тільки всередині неї,
            // а головна сторінка та /auth залишаться відкритими
            // Цей хук спрацьовує перед кожним маршрутом
            api.addHook('onRequest', async (request, reply) => {
                const header = request.headers.authorization;

                if (!header) {
                    return reply.code(401).send({ error: 'No Authorization header' });
                }

                const parts = header.split(' ');
                // за правилом заголовок має починатися з Bearer
                if (parts[0] !== 'Bearer' || !parts[1]) {
                    return reply.code(401).send({ error: 'Use Bearer token' });
                }

                const now = Math.floor(Date.now() / 1000);
                const result = verifyToken(parts[1], process.env.JWT_SECRET, now);

                if (!result.ok) {
                    return reply.code(401).send({ error: result.error });
                }

                request.user = result.payload;
            });


            api.get('/items', async (request, reply) => {
                try {
                    const params = new URLSearchParams(request.query).toString();
                    const url = process.env.EXTERNAL_API_URL + '/products?' + params;

                    const response = await fetch(url);

                    if (!response.ok) {
                        return reply.code(502).send({ error: 'External API error' });
                    }

                    const data = await response.json();
                    return data;
                } catch (e) {
                    return reply.code(502).send({ error: 'External API is not available' });
                }
            });
        },
        { prefix: '/api' }
    );

    return app;
}