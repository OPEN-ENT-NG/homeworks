import { routes, ng } from 'entcore';
import { homeworksController, folderController, notebookController, weekController, dayController } from './controllers'
import { scrollEntry } from './directives/scrollEntry';

const URL = new URLSearchParams(location.search);
const HAS_VIEW = URL.has("view");

function redirectToReact() {
	if (!HAS_VIEW && window.location.pathname !== "/homeworks/print/homeworks") {
	  window.location.replace("/homeworks?view=home");
	}
}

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
		.when('/create-homeworks', {
			action: 'createHomeworks'
		})
		.otherwise({
		  action: HAS_VIEW && "defaultView",
		  redirectTo: redirectToReact,
		});
});

ng.directives.push(scrollEntry)
ng.controllers.push(homeworksController, folderController, notebookController, weekController, dayController);
