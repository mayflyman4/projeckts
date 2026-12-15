// Strict YouTube channel URL validation.
// Accepts only:
//   https://(www.|m.)youtube.com/@handle[/]
//   https://(www.|m.)youtube.com/channel/UC<22 chars>[/]
// Everything else is rejected with a specific, human-readable reason.
(function (root) {
    const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
    const HANDLE_RE = /^@([A-Za-z0-9._-]{3,30})$/;
    const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;

    function fail(reason) {
        return { ok: false, reason };
    }

    function parseChannelUrl(input) {
        const raw = String(input ?? '').trim();
        if (!raw) return fail('Paste a YouTube channel URL.');
        if (/\s/.test(raw)) return fail('The URL must not contain spaces.');
        if (!/^https:\/\//i.test(raw)) {
            return fail('The URL must start with https:// (for example https://www.youtube.com/@yourchannel).');
        }

        let url;
        try {
            url = new URL(raw);
        } catch {
            return fail('That is not a valid URL.');
        }

        const host = url.hostname.toLowerCase();
        if (host === 'youtu.be') return fail('That is a video share link. Paste the channel URL instead.');
        if (!HOSTS.has(host)) return fail('Only youtube.com URLs are allowed.');
        if (url.port) return fail('The URL must not include a port.');
        if (url.username || url.password) return fail('The URL must not include a username or password.');
        const parts = url.pathname.replace(/\/$/, '').split('/').filter(Boolean);
        const first = parts[0] || '';
        if (['watch', 'shorts', 'live', 'embed', 'v'].includes(first.toLowerCase())) {
            return fail('That is a video URL. Paste the channel URL instead (open the channel and copy its address).');
        }
        if (first.toLowerCase() === 'playlist') return fail('That is a playlist URL. Paste the channel URL instead.');

        if (url.search) return fail('Remove everything after the "?" — the URL must not have query parameters.');
        if (url.hash) return fail('Remove everything after the "#".');
        if (url.pathname.includes('//')) return fail('The URL path is malformed.');
        if (parts.length === 0) return fail('That is the YouTube home page. Paste a channel URL.');
        if (first === 'c' || first === 'user') {
            return fail('Legacy /' + first + '/ URLs are not supported. Open the channel and copy its @handle URL.');
        }

        if (first.startsWith('@')) {
            const m = HANDLE_RE.exec(first);
            if (!m) {
                return fail('Invalid @handle. Handles are 3–30 characters: letters, numbers, ".", "_" or "-".');
            }
            if (parts.length > 1) return fail('Use only the channel address, e.g. https://www.youtube.com/@' + m[1]);
            return { ok: true, kind: 'handle', value: m[1], canonical: 'https://www.youtube.com/@' + m[1] };
        }

        if (first === 'channel') {
            const id = parts[1];
            if (!id || !CHANNEL_ID_RE.test(id)) {
                return fail('Invalid channel ID. It must start with "UC" followed by 22 characters.');
            }
            if (parts.length > 2) return fail('Use only the channel address, e.g. https://www.youtube.com/channel/' + id);
            return { ok: true, kind: 'id', value: id, canonical: 'https://www.youtube.com/channel/' + id };
        }

        return fail('Not a channel URL. Use https://www.youtube.com/@handle or https://www.youtube.com/channel/UC…');
    }

    root.parseChannelUrl = parseChannelUrl;
    if (typeof module !== 'undefined') module.exports = { parseChannelUrl };
})(typeof window !== 'undefined' ? window : globalThis);
