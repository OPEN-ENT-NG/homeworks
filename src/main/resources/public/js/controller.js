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

function FolderController($scope, model, template){

	$scope.notebookList = {}

	$scope.listMine = function(){
		http().get("homeworks/list").done(function(data){
			$scope.notebookList = data
			$scope.$apply('notebookList')
		})
		template.open('list', 'table-list')
	}

	$scope.listShared = function(){
		this.notebookList = {}
		template.open('list', 'table-list')
	}

	$scope.listDeleted = function(){
		this.notebookList = {}
		template.open('list', 'table-list')
	}

	$scope.longDate = function(dateStr){
		return moment(dateStr.split(' ')[0]).format('DD MMMM YYYY')
	}
}
