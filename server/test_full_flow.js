const http = require('http');

const email = 'fixed_' + Date.now() + '@test.com';
const password = 'password123';

const registerData = JSON.stringify({
    name: 'Fixed User',
    email: email,
    password: password
});

const loginData = JSON.stringify({
    email: email,
    password: password
});

const makeRequest = (options, data) => {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body }));
        });
        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
};

async function runTest() {
    try {
        // 1. Register
        console.log('1. Registering...');
        const regRes = await makeRequest({
            hostname: 'localhost', port: 5000, path: '/api/auth/register', method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': registerData.length }
        }, registerData);
        console.log(`   Status: ${regRes.statusCode}, Body: ${regRes.body}`);

        // 2. Login
        console.log('2. Logging in...');
        const loginRes = await makeRequest({
            hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': loginData.length }
        }, loginData);
        console.log(`   Status: ${loginRes.statusCode}`);

        const token = JSON.parse(loginRes.body).accessToken;
        if (!token) throw new Error('No token received');

        // 3. Create Note
        console.log('3. Creating Note...');
        const noteData = JSON.stringify({ title: 'Test Note', content: 'Content' });
        const createRes = await makeRequest({
            hostname: 'localhost', port: 5000, path: '/api/notes', method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'Content-Length': noteData.length }
        }, noteData);
        console.log(`   Status: ${createRes.statusCode}, Body: ${createRes.body}`);

        // 4. Get Notes
        console.log('4. Getting Notes...');
        const getRes = await makeRequest({
            hostname: 'localhost', port: 5000, path: '/api/notes', method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log(`   Status: ${getRes.statusCode}, Body: ${getRes.body}`);

    } catch (error) {
        console.error('Test failed:', error);
    }
}

runTest();
