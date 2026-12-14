import { buildApp } from './app.js';

const app = buildApp();

app.listen({ port: 3000 }, (err) => {
    if (err) {
        console.log(err);
        process.exit(1);
    }
    console.log('Server started: http://localhost:3000');
});
