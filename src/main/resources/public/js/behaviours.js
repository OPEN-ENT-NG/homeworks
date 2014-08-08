Behaviours.register('homeworks', {
	rights: {
		workflow: {
			view: 'fr.wseduc.homeworks.controllers.HomeworksController|view',
			create: 'fr.wseduc.homeworks.controllers.HomeworksController|createHomework'
		}
	},
	dependencies: {
		workflow: {
			//create: 'org.entcore.workspace.service.WorkspaceService|addDocument'
		}
	}
});
