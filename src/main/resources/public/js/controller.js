routes.define(function($routeProvider){
	$routeProvider
		.when('/view-homeworks/:id', {
			action: 'viewScrapbook'
		})
		.otherwise({
			action: 'defaultView'
		})
})

function HomeworksController($scope, template, route){
	$scope.template = template;

	route({
		defaultView: function(){
			template.open('main', 'library')
		}
	})

}

function FolderController($scope, template){

	$scope.listMine = function(){
		template.open('list', 'table-list')
	}

	$scope.listShared = function(){
		template.open('list', 'table-list')
	}

	$scope.listDeleted = function(){
		template.open('list', 'table-list')
	}

}
