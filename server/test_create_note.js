const http = require('http');

const loginData = JSON.stringify({
    email: 'test@example.com',
    password: 'password123'
});

const loginOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
    }
};

const createNoteRequest = (token) => {
    const noteData = JSON.stringify({
        title: 'Test Note ' + Date.now(),
        content: 'This is a test note.'
    });

    const noteOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/notes',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': noteData.length,
            'Authorization': `Bearer ${token}`
        }
    };

    const req = http.request(noteOptions, (res) => {
        console.log(`NOTE STATUS: ${res.statusCode}`);
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
            console.log(`NOTE BODY: ${chunk}`);
        });
    });

    req.on('error', (e) => {
        console.error(`Note request error: ${e.message}`);
    });

    req.write(noteData);
    req.end();
};

const req = http.request(loginOptions, (res) => {
    console.log(`LOGIN STATUS: ${res.statusCode}`);
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
        try {
            const parsed = JSON.parse(body);
            if (parsed.accessToken) {
                console.log('Login successful, creating note...');
                createNoteRequest(parsed.accessToken);
            } else {
                console.log('Login failed:', body);
                // Try registering if login fails
                registerAndCreate();
            }
        } catch (e) {
            console.error('Login parse error:', e);
        }
    });
});

req.on('error', (e) => {
    console.error(`Login request error: ${e.message}`);
});

req.write(loginData);
req.end();

function registerAndCreate() {
    // Implement register logic similar to test-req.js if needed
    console.log("Please register 'test@example.com' first or use existing user.");
}
