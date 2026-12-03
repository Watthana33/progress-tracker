export default async function handler(req, res) {
    try {
        const response = await fetch('https://homecoming.udontech.ac.th/api/public/sales-summary', {
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) {
            return res.status(response.status).json({ error: 'Upstream API error' });
        }
        const data = await response.json();
        res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
        return res.status(200).json(data);
    } catch (err) {
        return res.status(500).json({ error: err.message || 'Fetch failed' });
    }
}
