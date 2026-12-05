
function getTelegramUrl(url) {
    const baseUrl = 'b.cornradio.org';

    const viewID = '&rhash=c2f307ca50b042'

    const start = 'https://t.me/iv?url=';

    const encodeUrl = encodeURIComponent(url);

    return start + baseUrl + encodeUrl + viewID;
}

console.log(getTelegramUrl('/p/traychrome-v2.0/'));
