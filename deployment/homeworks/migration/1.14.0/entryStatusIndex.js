db.homeworks.entriesStatus.ensureIndex({ "homeworkId" : 1, "entryId": 1, "userId": true }, { background: true });
db.homeworks.entriesStatus.ensureIndex({ "homeworkId" : 1, "entryId": 1 }, { background: true });
db.homeworks.entriesStatus.ensureIndex({ "homeworkId" : 1 }, { background: true });