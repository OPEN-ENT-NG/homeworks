import { routes, ng } from 'entcore/entcore';
import { homeworksController, folderController, notebookController, weekController, dayController } from './controllers'

routes.define(function($routeProvider){
	$routeProvider
		.when('/view-homeworks/:id', {
			action: 'viewNotebook'
		})
		.otherwise({
			action: 'defaultView'
		})
});

ng.controllers.push(homeworksController, folderController, notebookController, weekController, dayController);