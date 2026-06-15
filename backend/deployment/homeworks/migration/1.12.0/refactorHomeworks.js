var uuid = function() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

var firstRecurrenceDate = function(data, repeatId) {
    var minDate;
    data && data.forEach(function(day){
        if (day.entries && day.entries.findIndex(function(entry){ return entry.repeatId === repeatId; }) !== -1) {
            var dayDate = new Date(day.date);
            if (!minDate || (minDate > dayDate)) {
                minDate = dayDate;
            }
        }
    });
    if (minDate) {
        switch(minDate.getDay()) {
            case 0: return 'Su';
            case 1: return 'M';
            case 2: return 'Tu';
            case 3: return 'W';
            case 4: return 'Th';
            case 5: return 'F';
            case 6: return 'Sa';
        }
    }
    return null;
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
var totalNumberOfSundaysRemoved = 0;
var totalNumberOfSharingUpdated = 0;
var totalNumberOfDocumentsWithRepeats = 0;
var totalNumberOfRepeatsRemoved = 0;
var totalNumberOfDayRepeats = 0;
var totalNumberOfWeekRepeats = 0;
var totalNumberOfMonthRepeats = 0;

db.homeworks.find({}).forEach(function(document){
    totalNumberOfDocuments++;
    var documentAsJson = JSON.parse(JSON.stringify(document));
    var setObject = {};

    if (documentAsJson.repeats && documentAsJson.repeats.length > 0) {
        totalNumberOfDocumentsWithRepeats++;
        documentAsJson.repeats.forEach(function(repeat){
            if (!repeat.pattern.pace) return;
            var firstDate = firstRecurrenceDate(documentAsJson.data, repeat.id);
            if (firstDate != null) {
                repeat.pattern.days.push(firstDate);
            } else {
                // This repeat is unused, we mark it as to delete
                repeat.toDelete = true;
                totalNumberOfRepeatsRemoved++;
                return;
            }
            switch (repeat.pattern.pace) {
                case "day":
                    totalNumberOfDayRepeats++;
                    if (repeat.pattern.paceSize === 1) {
                        repeat.pattern.days = ['M', 'Tu', 'W', 'Th', 'F', 'Sa'];
                    }
                    else if (repeat.pattern.paceSize === 7 || repeat.pattern.paceSize === 14) {
                        repeat.pattern.paceSize /= 7;
                    } else {
                        repeat.pattern.paceSize = 0;
                    }
                    break;
                case "week":
                    totalNumberOfWeekRepeats++;
                    if (repeat.pattern.paceSize !== 1 && repeat.pattern.paceSize !== 2) {
                        repeat.pattern.paceSize = 0;
                    }
                    break;
                case "month":
                    totalNumberOfMonthRepeats++;
                    repeat.pattern.paceSize = 0;
                    break;
            }
            delete repeat.pattern.pace;
            delete repeat.pattern.alldays;
        });
        if (totalNumberOfRepeatsRemoved > 0 || totalNumberOfDayRepeats > 0 ||
            totalNumberOfWeekRepeats > 0 || totalNumberOfMonthRepeats > 0) {
                setObject["repeats"] = documentAsJson.repeats.filter(function(repeat){ return !repeat.toDelete; });
            }
    }

    if (documentAsJson.data && documentAsJson.data.length > 0) {
        var numberOfDays = documentAsJson.data.length;
        documentAsJson.data = documentAsJson.data.filter(function(day){
            // 0 means Sunday
            return new Date(day.date).getDay() !== 0;
        });
        var numberOfDaysWithoutSundays = documentAsJson.data.length;

        var numberOfEntriesUpdated = 0;
        documentAsJson.data.forEach(function(day){
            day.entries && day.entries.forEach(function(entry){
                if (!entry["_id"]) {
                    entry["_id"] = uuid();
                    numberOfEntriesUpdated++;
                }
            });
        });
        if (numberOfEntriesUpdated > 0 || numberOfDays !== numberOfDaysWithoutSundays) {
            setObject["data"] = documentAsJson.data;
            totalNumberOfEntriesUpdated += numberOfEntriesUpdated;
            totalNumberOfSundaysRemoved += (numberOfDays - numberOfDaysWithoutSundays);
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

    if (setObject["repeats"] || setObject["data"] || setObject["shared"]) {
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
print("Total number of documents with repeats: " + totalNumberOfDocumentsWithRepeats);
print("Total number of repeats removed: " + totalNumberOfRepeatsRemoved);
print("Total number of day repeats: " + totalNumberOfDayRepeats);
print("Total number of week repeats: " + totalNumberOfWeekRepeats);
print("Total number of month repeats: " + totalNumberOfMonthRepeats);
print("Total number of entries updated : " + totalNumberOfEntriesUpdated);
print("Total number of sunday entries removed : " + totalNumberOfSundaysRemoved);
print("Total number of sharings updated: " + totalNumberOfSharingUpdated);
print("Total number of documents updated: " + totalNumberOfDocumentsUpdated);