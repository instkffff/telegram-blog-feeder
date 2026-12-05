import { db } from './db.js'

function getIDList(type = 'all') {
    const where = type === 'send' ? 'WHERE SEND = 1'
        : type === 'unsend' ? 'WHERE SEND = 0'
        : '';
    return db.prepare(`SELECT ID FROM articleList ${where} ORDER BY ID`)
        .all().map(r => r.ID);
}

function getArticle(ID) {
    const row = db.prepare('SELECT ID, TIME, TITLE, URL, SEND FROM articleList WHERE ID = ?').get(ID);
    return row || null;
}

export { getIDList, getArticle };
