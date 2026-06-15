var addPace = function(itemdate, pace, paceSize) {
    switch(pace) {
        case "day": itemdate.setDate(itemdate.getDate() + paceSize); break;
        case "week": itemdate.setDate(itemdate.getDate() + (paceSize * 7)); break;
        case "month": itemdate.setMonth(itemdate.getMonth() + paceSize); break;
    }
}

var bulk = [];
var numberOfDocuments = 0;
var numberOfDocumentsWithRepeats = 0;
var totalNumberOfRepeats = 0;
var numberOfHomeworksCreated = 0;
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
                    itemdate.setHours(0,0,0,0);
                    var endDate = new Date(repeat.endDate);
                    endDate.setHours(0,0,0,0);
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