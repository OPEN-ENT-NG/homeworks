var counter = 0;
var OLD_RIGHT = "fr-wseduc-homeworks-controllers-HomeworksController|getHomework"
var NEW_RIGHT_GET = "fr-wseduc-homeworks-controllers-HomeworksController|getEntryStatus"
var NEW_RIGHT_PUT = "fr-wseduc-homeworks-controllers-HomeworksController|updateEntryStatus"
db.homeworks.find({["shared."+OLD_RIGHT]: true}, {"shared":1}).forEach(function(doc) {
	var modified = false;
	for (var i = 0; i < doc.shared.length; i++) {
		if (OLD_RIGHT in doc.shared[i] && !(NEW_RIGHT_GET in doc.shared[i])) {
			doc.shared[i][NEW_RIGHT_GET] = true;
			doc.shared[i][NEW_RIGHT_PUT] = true;
			modified = true;
		}
	}
	if (modified) {
		db.homeworks.update({"_id" : doc._id}, { $set : { "shared" : doc.shared}});
        counter++
	}
});
print("Homeworks modified: "+counter)