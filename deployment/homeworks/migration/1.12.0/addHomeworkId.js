var uuid = function() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

var numberOfDocuments = 0;
var numberOfDocumentsUpdated = 0;
var numberOfEntriesUpdated = 0;
db.homeworks.find({}).forEach(function(document){
    numberOfDocuments++;
    if (!document.data || document.data.length == 0) return;
    var documentAsJson = JSON.parse(JSON.stringify(document));
    documentAsJson.data.forEach(function(day){
        var cpt = 0;
        day.entries && day.entries.forEach(function(entry){
            if (!entry["_id"]) {
                entry["_id"] = uuid();
                cpt++;
            }
        });
        numberOfEntriesUpdated += cpt;
        if (cpt > 0) numberOfDocumentsUpdated++;
    });
    try {
        db.homeworks.updateOne(
            { "_id": document._id},
            { "$set": { "data": documentAsJson.data }}
        );
    } catch(err) {
        print(err + " | " + document._id);
    }
});
print("Total number of documents : " + numberOfDocuments);
print("Total number of documents updated: " + numberOfDocumentsUpdated);
print("Total number of entries updated : " + numberOfEntriesUpdated);