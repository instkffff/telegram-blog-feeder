/* 
// 创建数据库 

数据库名 articleList.db

数据库表名 articleList

数据库表字段
ID 顺序ID
TIME 发布时间
URL 文章URL
SEND 是否发送到 Telegram 0 1
*/


import sqlite3 from 'better-sqlite3'

const db = new sqlite3('articleList.db')

db.exec(`
  CREATE TABLE IF NOT EXISTS articleList (
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    TIME TEXT,
    TITLE TEXT,
    URL TEXT,
    SEND INTEGER DEFAULT 0
  )
`)

db.close()
