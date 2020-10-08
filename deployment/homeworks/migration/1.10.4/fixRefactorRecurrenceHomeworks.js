var addPace = function(itemdate, pace, paceSize) {
    switch(pace) {
        case "day": itemdate.setDate(itemdate.getDate() + paceSize); break;
        case "week": itemdate.setDate(itemdate.getDate() + (paceSize * 7)); break;
        case "month": itemdate.setMonth(itemdate.getMonth() + paceSize); break;
    }
}

var bulk = [];

/* Remove all repeats from the 2nd */
db.homeworks.find({}).forEach(function(document){
    numberOfDocuments++;
    if (!document.repeats || document.repeats.length == 0) return;
    // Sort data field by ascending date to keep only the first repeat 
    document.data.sort(function (a, b) {
        return a.date - b.date;
    });
    var isFirstRepeat = true; 
    document.repeats.forEach(function(repeat){
        isFirstRepeat = true; 
        document.data && document.data.forEach(function(homework){
            homework.entries && homework.entries.forEach(function(entry, index, object){
                if (entry.repeatId && entry.repeatId == repeat.id && isFirstRepeat) {
                    isFirstRepeat = false;
                } else if (entry.repeatId && entry.repeatId == repeat.id && !isFirstRepeat) {
                    object.splice(index, 1);
                }
            });
        });
    });
    bulk.push({
        "updateOne": {
            "filter": { "_id": document._id },
            "update": {
                "$set": { "data": document.data }
            }
        }
    });
});
db.homeworks.bulkWrite(bulk);


bulk = [];
var numberOfDocuments = 0;
var numberOfDocumentsWithRepeats = 0;
var totalNumberOfRepeats = 0;
var numberOfHomeworksCreated = 0;

/* Re-create all repeats from the 2nd */
db.homeworks.find({}).forEach(function(document){
    numberOfDocuments++;
    var documentAsJson = JSON.parse(JSON.stringify(document));
    if (!document.repeats || document.repeats.length == 0) return;
    numberOfDocumentsWithRepeats++;
    const repeats = document.repeats;
    totalNumberOfRepeats += document.repeats.length;
    
    document.data && document.data.forEach(function(homework){
        homework.entries && homework.entries.forEach(function(entry){
            if (entry.repeatId) {
                var repeat = repeats.find(function(repeat){ return repeat.id == entry.repeatId; });
                if (repeat) {
                    var itemdate = new Date(homework.date);
                    itemdate.setUTCHours(0,0,0,0);
                    var endDate = new Date(repeat.endDate);
                    endDate.setUTCHours(0,0,0,0);
                    var itemdatePlusOneYear = new Date(itemdate);
                    itemdatePlusOneYear.setFullYear(itemdatePlusOneYear.getFullYear() + 1);
                    addPace(itemdate, repeat.pattern.pace, repeat.pattern.paceSize);
                    while(itemdate <= endDate) {
                        var newDate = itemdate.toISOString().split('T')[0];
                        var item = documentAsJson.data.find(function(item){ return item.date == newDate; });
                        var newEntry = {
                            title: entry.title,
                            value: entry.value,
                            repeatId : entry.repeatId
                        };
                        if (item) {
                            if (!item.entries) item.entries = [];
                            item.entries.push(newEntry);
                        } else {
                            documentAsJson.data.push({
                                date: newDate,
                                entries: [newEntry]
                            });
                        }
                        numberOfHomeworksCreated++;
                        var tempDate = new Date(itemdate);
                        addPace(itemdate, repeat.pattern.pace, repeat.pattern.paceSize);
                        if (itemdate > itemdatePlusOneYear) {
                            var repeatAsJson = documentAsJson.repeats.find(function(repeat){ return repeat.id == entry.repeatId; });
                            repeatAsJson && (repeatAsJson.endDate = tempDate.toISOString()); 
                            break;
                        }
                    }
                }
            }
        });
    });
    bulk.push({
        "updateOne": {
            "filter": { "_id": document._id },
            "update": {
                "$set": { "data": documentAsJson.data, "repeats": documentAsJson.repeats }
            }
        }
    });
});
print("Total number of documents : " + numberOfDocuments);
print("Total number of documents with recurrent homeworks: " + numberOfDocumentsWithRepeats);
print("Total number of recurrent homeworks : " + totalNumberOfRepeats);
print("Total number of newly created homeworks : " + numberOfHomeworksCreated);
db.homeworks.bulkWrite(bulk);