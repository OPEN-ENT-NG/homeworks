import { model, Behaviours } from 'entcore/entcore'
import { _ } from 'entcore/libs/underscore/underscore'
import http from 'axios'

console.log('homeworks behaviours loaded')

let homeworksBehaviours = {
	resources: [],
	rights: {
		workflow: {
			view: 'fr.wseduc.homeworks.controllers.HomeworksController|view',
			create: 'fr.wseduc.homeworks.controllers.HomeworksController|createHomework'
		},
		resource: {
			read: { right: "fr-wseduc-homeworks-controllers-HomeworksController|getHomework" },
			contrib: { right: "fr-wseduc-homeworks-controllers-HomeworksController|updateHomeworks" },
			manager: { right: "fr-wseduc-homeworks-controllers-HomeworksController|addRights" }
		},
	},
	dependencies: {},
	resourceRights: function(){
		return ['read', 'contrib', 'manager']
	},
	loadResources: async function(callback){
		let homeworks = await http.get('/homeworks/list');
		homeworksBehaviours.resources = _.map(_.where(homeworks.data, { trashed: 0 }), (homework) => {
			homework.icon = homework.icon || '/img/illustrations/notebook-default.png';
			return {
				title: homework.title,
				owner: homework.owner,
				icon: homework.icon,
				path: '/homeworks#/view-homeworks/' + homework._id,
				_id: homework._id
			};
		});
		callback(this.resources);
	}
};

Behaviours.register('homeworks', homeworksBehaviours);
