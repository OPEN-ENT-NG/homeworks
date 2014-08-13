var homeworksResources = {
	read: {
		right: "fr-wseduc-homeworks-controllers-HomeworksController|getHomework"
	},
	contrib: {
		right: "fr-wseduc-homeworks-controllers-HomeworksController|updateHomeworks"
	},
	manager: {
		right: "fr-wseduc-homeworks-controllers-HomeworksController|addRights",
	}
}

Behaviours.register('homeworks', {
	rights: {
		workflow: {
			view: 'fr.wseduc.homeworks.controllers.HomeworksController|view',
			create: 'fr.wseduc.homeworks.controllers.HomeworksController|createHomework'
		}
	},
	dependencies: {
		workflow: {
			create: 'org.entcore.workspace.service.WorkspaceService|addDocument'
		}
	},
	resource: function(resource){
		if(!resource.myRights){
			resource.myRights = {};
		}

		for(var behaviour in homeworksResources){
			if(model.me.hasRight(resource, homeworksResources[behaviour]) || model.me.userId === resource.owner.userId){
				if(resource.myRights[behaviour] !== undefined){
					resource.myRights[behaviour] = resource.myRights[behaviour] && homeworksResources[behaviour];
				}
				else{
					resource.myRights[behaviour] = homeworksResources[behaviour];
				}
			}
		}

		if(model.me.userId === resource.owner){
			resource.myRights.share = homeworksResources[behaviour];
		}

		return resource;
	},
	resourceRights: function(){
		return ['read', 'contrib', 'manager']
	}
});
