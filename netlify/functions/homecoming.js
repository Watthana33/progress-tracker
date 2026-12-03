exports.handler = async function () {
    try {
        const response = await fetch('https://homecoming.udontech.ac.th/api/public/sales-summary', {
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) {
            return { statusCode: response.status, body: JSON.stringify({ error: 'Upstream API error' }) };
        }
        const data = await response.json();
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'public, max-age=30'
            },
            body: JSON.stringify(data)
        };
    } catch (err) {
        return { statusCode: 500, body: JSON.stringify({ error: err.message || 'Fetch failed' }) };
    }
};
