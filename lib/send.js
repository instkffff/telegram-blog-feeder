import { getIDList, getArticle } from '../sqlite/read.js'

function sendList() {
    let unsend = []
    const IDList = getIDList('unsend')
    for (let i = 0; i < IDList.length; i++) {
        const ID = IDList[i]
        const article = getArticle(ID)
        unsend.push(article)
    }
    return unsend
}

console.log(getIDList('unsend'))

console.log(sendList());

export { sendList }
