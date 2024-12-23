import { routes, ng } from 'entcore';
import { homeworksController, folderController, notebookController, weekController, dayController } from './controllers'
import { scrollEntry } from './directives/scrollEntry';

routes.define(function($routeProvider){
	$routeProvider
		.when('/view-homeworks/:id', {
			action: 'viewNotebook'
		})
		.when('/edit-homeworks/:id', {
			action: 'editNotebook'
		})
		.when('/create-homeworks', {
			action: 'createHomeworks'
		})
		.otherwise({
			action: 'defaultView'
		})
});

ng.directives.push(scrollEntry)
ng.controllers.push(homeworksController, folderController, notebookController, weekController, dayController);
