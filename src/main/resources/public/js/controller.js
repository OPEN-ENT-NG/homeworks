/**
	Application routes.
**/
routes.define(function($routeProvider){
	$routeProvider
		.when('/view-homeworks/:id', {
			action: 'viewScrapbook'
		})
		.otherwise({
			action: 'defaultView'
		})
})

/**
	Wrapper controller
	------------------
	Main controller.
**/
function HomeworksController($scope, template, route){

	$scope.template = template;

	route({
		defaultView: function(){
			template.open('main', 'library')
		}
	})

	$scope.longDate = function(dateStr){
		return moment(dateStr.split(' ')[0]).format('DD MMMM YYYY')
	}

}

/**
	FolderController
	----------------
	Homework notebooks are split in 3 "folders" :
		- Ownermade
		- Shared
		- Deleted
	This controller helps dealing with these 3 views.
**/
function FolderController($scope, model, template){

	$scope.notebookList = model.notebooks
	$scope.filterNotebooks = {}

	http().get("homeworks/list").done(function(data){
		$scope.notebookList.load(data)
	})

	$scope.listMine = function(){
		$scope.filterNotebooks = {
			"owner.userId": model.me.userId,
			"trashed" : "0"
		}
		template.open('list', 'table-list')
	}

	$scope.listShared = function(){
		$scope.filterNotebooks = {
			"shared" : [model.me.userId]
		}
		template.open('list', 'table-list')
	}

	$scope.listDeleted = function(){
		$scope.filterNotebooks = {
			"trashed" : "1"
		}
		template.open('list', 'table-list')
	}

}
