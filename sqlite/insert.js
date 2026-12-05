import { db } from './db.js'

function insert(article) {
    const stmt = db.prepare(
        'INSERT INTO articleList (TIME, TITLE, URL, SEND) VALUES (?, ?, ?, ?)'
    );
    const info = stmt.run(article.TIME, article.TITLE, article.URL, article.SEND);
    return info.lastInsertRowid;
}

function setSend(id) {
    db.prepare('UPDATE articleList SET SEND = 1 WHERE id = ?').run(id);
}

setSend(1);

export { insert, setSend };
