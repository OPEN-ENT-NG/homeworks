var uuid = function() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// This is the right we use to identify users and groups which had the right to modify entries
var modifyEntriesRight = "fr-wseduc-homeworks-controllers-HomeworksController|modifyEntries"

// These are the new rights we'll give to these users and groups
var modifyEntryRight = "fr-wseduc-homeworks-controllers-HomeworksController|modifyEntry";
var deleteEntryRight = "fr-wseduc-homeworks-controllers-HomeworksController|deleteEntry";
var modifyRecurrenceEntriesRight = "fr-wseduc-homeworks-controllers-HomeworksController|modifyRecurrenceEntries";
var deleteRecurrenceEntriesRight = "fr-wseduc-homeworks-controllers-HomeworksController|deleteRecurrenceEntries";


var totalNumberOfDocuments = 0;
var totalNumberOfDocumentsUpdated = 0;
var totalNumberOfEntriesUpdated = 0;
var totalNumberOfSharingUpdated = 0;

db.homeworks.find({}).forEach(function(document){
    totalNumberOfDocuments++;
    var documentAsJson = JSON.parse(JSON.stringify(document));
    var setObject = {};

    if (documentAsJson.data && documentAsJson.data.length > 0) {
        var numberOfEntriesUpdated = 0;
        documentAsJson.data.forEach(function(day){
            day.entries && day.entries.forEach(function(entry){
                if (!entry["_id"]) {
                    entry["_id"] = uuid();
                    numberOfEntriesUpdated++;
                }
            });
        });
        if (numberOfEntriesUpdated > 0) {
            setObject["data"] = documentAsJson.data;
            totalNumberOfEntriesUpdated += numberOfEntriesUpdated;
        }
    }

    if (documentAsJson.shared && documentAsJson.shared.length > 0) {
        var numberOfSharingUpdated = 0;
        documentAsJson.shared.forEach(elem => {
            if (elem[modifyEntriesRight]) {
                delete elem[modifyEntriesRight];
                elem[modifyEntryRight] = true;
                elem[deleteEntryRight] = true;
                elem[modifyRecurrenceEntriesRight] = true;
                elem[deleteRecurrenceEntriesRight] = true;
                numberOfSharingUpdated++;
            }
        });
        if (numberOfSharingUpdated > 0) {
            setObject["shared"] = documentAsJson.shared;
            totalNumberOfSharingUpdated += numberOfSharingUpdated;
        }
    }

    if (setObject["data"] || setObject["shared"]) {
        try {
            db.homeworks.updateOne(
                { "_id": documentAsJson._id },
                { "$set": setObject }
            );
            totalNumberOfDocumentsUpdated++;
        } catch(err) {
            print(err + " | " + document._id);
        }
    }

});

print("Total number of documents : " + totalNumberOfDocuments);
print("Total number of entries updated : " + totalNumberOfEntriesUpdated);
print("Total number of sharings updated: " + totalNumberOfSharingUpdated);
print("Total number of documents updated: " + totalNumberOfDocumentsUpdated);