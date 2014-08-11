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
	$scope.select = { all: false }

	var DEFAULT_VIEW = function(){ $scope.listMine() }

	/////////////////////
	//Notebook listing //
	/////////////////////

	var refreshListing = function(folder){
		$scope.select.all = false
		$scope.notebookList.sync()
		if(typeof folder === "string")
			$scope.notebookList.folder = folder
	}

		//Owner//
	$scope.listMine = function(){
		refreshListing("mine")
		$scope.filterNotebooks = {
			"owner.userId": model.me.userId,
			"trashed": "0"
		}
		template.open('list', 'table-list')
	}
		//Shared//
	$scope.listShared = function(){
		refreshListing("shared")
		$scope.filterNotebooks = {
			"shared": [model.me.userId]
		}
		template.open('list', 'table-list')
	}
		//Deleted//
	$scope.listDeleted = function(){
		refreshListing("trash")
		$scope.filterNotebooks = {
			"trashed": "1"
		}
		template.open('list', 'table-list')
	}

	//Deep filtering an Object based on another Object properties
	//Supports "dot notation" for accessing nested objects ({a {b: 1}} can be filtered using {"a.b": 1})
	var deepObjectFilter = function(object, filter){
		for(prop in filter){
			var splitted_prop 	= prop.split(".")
			var obj_value 		= object
			var filter_value 	= filter[prop]
			for(i = 0; i < splitted_prop.length; i++){
				obj_value 		= obj_value[splitted_prop[i]]
			}
			if(filter_value instanceof Object && obj_value instanceof Object){
				if(!deepObjectFilter(obj_value, filter_value))
					return false
			} else if(obj_value !== filter_value)
				return false
		}
		return true
	}
	var notebookObjectFiltering = function(item){ return deepObjectFilter(item, $scope.filterNotebooks) }
	var selectMultiple = function(items){
		_.forEach(items, function(item){ item.selected = true })
	}

	$scope.switchAll = function(){
		if($scope.select.all){
			selectMultiple($scope.notebookList.select(notebookObjectFiltering))
		}
		else{
			$scope.notebookList.deselectAll();
		}
	}

	//////////////////////////////////////
	// Notebook creation & modification //
	//////////////////////////////////////

	$scope.newNotebook = function(){
		template.open('list', 'notebook-infos')
		$scope.notebook = new Notebook()
	}

	$scope.editInfos = function(){
		template.open('list', 'notebook-infos')
		$scope.notebook = $scope.notebookList.selection()[0]
	}

	$scope.removeIcon = function(){
		$scope.notebook.thumbnail = ""
	}


	$scope.saveInfos = function(){
		if(!$scope.notebook.title){
			notify.error('homeworks.title.missing')
			return;
		}
		if($scope.notebook._id){
			$scope.notebook.update()
		}
		else{
			$scope.notebook.create()
		}

		$scope.listMine()
	}

	$scope.closeInfos = function(){
		$scope.listMine()
	}

	//Default view displayed on opening
	DEFAULT_VIEW()

}
