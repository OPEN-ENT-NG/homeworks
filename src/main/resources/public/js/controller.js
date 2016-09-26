/**
	Application routes.
**/
routes.define(function($routeProvider){
	$routeProvider
		.when('/view-homeworks/:id', {
			action: 'viewNotebook'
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
function HomeworksController($scope, $rootScope, model, template, route, date){

	$scope.template = template;
	$scope.display = {};

	route({
		defaultView: function(){
			$scope.openView('main', 'library')
		},
        viewNotebook: function(params){
            $scope.notebookList      = model.notebookCollection.notebooks
            $rootScope.notebook      = new Notebook()
            $rootScope.notebook.data = {}
            $rootScope.notebook._id  = params.id
            $rootScope.notebook.get(function(){
				$rootScope.notebook.behaviours('homeworks')
                $scope.openView('main', 'notebook')
            }).error(function(){
				$scope.openView('main', 'notfound')
			})
        }
	})

	$rootScope.longDate = function(dateStr){
		return date.create(dateStr).format('DD MMMM YYYY')
	}

	$scope.openView = function(container, view){
		if(container === "lightbox")
			$scope.display.lightbox = true;
		else
			$scope.display.lightbox = false;
		template.open(container, view)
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
function FolderController($scope, $rootScope, model, template){

	$scope.notebookList = model.notebookCollection.notebooks
	$scope.filterNotebooks = {}
	$scope.select = { all: false }
	$scope.ordering = 'title'

	var DEFAULT_VIEW = function(){
		if(model.me.workflow.homeworks.create !== true)
			$scope.listShared()
		else
			$scope.listMine()
	}

	//////////////////////
	// Notebook listing //
	//////////////////////

	var refreshListing = function(folder){
		$scope.select.all = false
		$scope.notebookList.sync()
		if(typeof folder === "string")
			$scope.notebookList.folder = folder
		if(!template.contains('list', 'table-list') && !template.contains('list', 'icons-list'))
			$scope.openView('list', 'icons-list')
	}

		//Owner//
	$scope.listMine = function(){
		$scope.filterNotebooks = {
			"owner.userId": model.me.userId,
			"trashed": 0
		}
		refreshListing("mine")
	}
		//Shared//
	$scope.listShared = function(){
		$scope.filterNotebooks = function(item){
			return item.owner.userId !== model.me.userId
		}
		refreshListing("shared")
	}
		//Deleted//
	$scope.listDeleted = function(){
		$scope.filterNotebooks = {
			"trashed": 1
		}
		refreshListing("trash")
	}

	//Deep filtering an Object based on another Object properties
	//Supports "dot notation" for accessing nested objects, ex: ({a {b: 1}} can be filtered using {"a.b": 1})
	var deepObjectFilter = function(object, filter){
		for(var prop in filter){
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
			if(typeof $scope.filterNotebooks === "function"){
				selectMultiple($scope.notebookList.filter($scope.filterNotebooks).filter(function(item){ return item.myRights.manager !== undefined }))
			} else {
				selectMultiple($scope.notebookList.filter(notebookObjectFiltering).filter(function(item){ return item.myRights.manager !== undefined }))
			}
		}
		else{
			$scope.notebookList.deselectAll();
		}
	}

	$scope.orderBy = function(what){
		$scope.ordering = ($scope.ordering === what ? '-' + what : what)
	}

	$scope.openNotebook = function(notebook){
		$rootScope.notebook = notebook
		$scope.openView('main', 'notebook')
	}

	/////////////////////////////////////
	// Notebook creation /modification //
	/////////////////////////////////////

	$scope.newNotebook = function(){
		$scope.notebook = new Notebook()
		$scope.notebookList.deselectAll()
		$scope.select.all = false
		$scope.openView('list', 'notebook-infos')
	}

	$scope.editInfos = function(){
		$scope.notebook = $scope.notebookList.selection()[0]
		$scope.openView('list', 'notebook-infos')
	}

	$scope.removeIcon = function(){
		$scope.notebook.thumbnail = ""
	}

	$scope.removeNotebooks = function(){
		$scope.notebookList.remove()
		if(template.contains('list', 'notebook-infos'))
			$scope.closeInfos()
	}

	$scope.saveInfos = function(){
		if(!$scope.notebook.title){
			notify.error('homeworks.title.missing')
			return;
		}
		if($scope.notebook._id){
			$scope.notebook.update(DEFAULT_VIEW)
		}
		else{
			$scope.notebook.create(DEFAULT_VIEW)
		}
	}

	$scope.closeInfos = function(){
		DEFAULT_VIEW()
	}

	$scope.shareNotebook = function(){
		$rootScope.sharedNotebooks = $scope.notebookList.selection()
		$scope.openView('lightbox', 'share')
	}

	$rootScope.$on('share-updated', function(){
		$scope.notebookList.sync()
	})

	//Default view displayed on opening
	DEFAULT_VIEW()

}

/**
	NotebookController
	------------------
	Used to choose between week view (read only mode) and day view (read or modification).
**/
function NotebookController($scope, template, route, date){
	$scope.formatInfos = function(dt){
		return date.create(dt).format("dddd LL")
	}

	$scope.formatDate = function(dt){ return date.create(dt).format('ddd D') }
	$scope.notebookBackground = "white"
	$scope.backgroundDay = function(day_nb){
		switch(day_nb){
			case 0: return "backgroundMonday"
			case 1: return "backgroundTuesday"
			case 2: return "backgroundWednesday"
			case 3: return "backgroundThursday"
			case 4: return "backgroundFriday"
			case 5: return "backgroundSaturday"
		}
	}
    $scope.translateWeekDay = function(day_nb){
        day = date.create($scope.pickedDayOfWeek).startOf('week').weekday(day_nb)
        return day.format('dddd')
    }

	template.open('notebookView', 'weekviewer')
}

/**
	WeekController
	--------------
	Used when viewing homeworks for the whole week.
**/
function WeekController($scope, $rootScope, date){
	$scope.pickedDayOfWeek = $rootScope.pickedDay ? $rootScope.pickedDay : new Date()

	$scope.getFormattedFirstOfWeek = function(dt){ return date.create(dt).startOf('week').format('Do MMMM') }
	$scope.getFormattedLastOfWeek = function(dt){ return date.create(dt).endOf('week').format('Do MMMM') }
	$scope.notebookBackground = "white"

	$scope.previousWeek = function(){
		$scope.pickedDayOfWeek = date.create($scope.pickedDayOfWeek).startOf('week').weekday(-7)
	}
	$scope.nextWeek = function(){
		$scope.pickedDayOfWeek = date.create($scope.pickedDayOfWeek).startOf('week').weekday(7)
	}

	$scope.filterHomeworks = function(item){
		return item.entries.length > 0 && date.create(item.date) >= date.create($scope.pickedDayOfWeek).startOf('week') && date.create(item.date) <= date.create($scope.pickedDayOfWeek).endOf('week')
	}

	$scope.viewDay = function(day_nb){
		$rootScope.pickedDay = date.create($scope.pickedDayOfWeek).startOf('day').weekday(day_nb)

		var resource = $rootScope.notebook
		var behaviourName = 'contrib'

		var cannotModify = (resource instanceof Array && _.find(resource, function(resource){ return !resource.myRights || resource.myRights[behaviourName] === undefined; }) !== undefined) ||
					(resource instanceof Model && (!resource.myRights || !resource.myRights[behaviourName]));

		if(!cannotModify)
			template.open('notebookView', 'dayeditor')
		else
			template.open('notebookView', 'dayviewer')
	}

	$scope.disableResizableElement = true

	$rootScope.notebook.get(function(){ $scope.$apply() })
}

/**
	DayController
	--------------
	Used when viewing /modifying homeworks for a single day.
**/
function DayController($scope, $rootScope, date){
	$scope.formatTitle = function(dt){ return date.create(dt).format('dddd LL') }
	if(!$rootScope.notebook.data){
		$rootScope.notebook.data = []
	}
	$scope.notebookData = $rootScope.notebook.data
	$scope.placeholderTitle = lang.translate('homeworks.titlePlaceholder')
	$scope.newLineTitle = lang.translate('homeworks.newLineTitle')
	$scope.notebookBackground = $scope.backgroundDay(date.create($rootScope.pickedDay).weekday())

	$scope.filterHomeworks = function(item){
		return item.entries.length > 0 && date.create(item.date).startOf('day').diff(date.create($rootScope.pickedDay).startOf('day')) === 0
	}

	$scope.viewDay = function(day_nb){
		$scope.notebookBackground = $scope.backgroundDay(day_nb)
		$rootScope.pickedDay = date.create($rootScope.pickedDay).weekday(day_nb)
	}

	$scope.backToWeek = function(){
		template.open('notebookView', 'weekviewer')
	}

	$scope.deleteLine = function(homeworks, index){
		homeworks.entries.splice(index, 1)
		http().putJson("/homeworks/" + $rootScope.notebook._id + "/entries", homeworks)
	}

	$scope.addFirstLine = function(){
		$rootScope.notebook.data.push({
			date: date.create($rootScope.pickedDay).format("YYYY-MM-DD"),
			entries: [{
				title:"",
				value:""
			}]
		})
	}

	$scope.addLine = function(homeworks){
		homeworks.entries.push({
			title:"",
			value:""
		})
	}

	$scope.createLine = function(){
		if($scope.parsedData.length === 0 || $scope.parsedData[0].entries === undefined){
			$scope.addFirstLine()
		} else {
			$scope.parsedData[0].entries.push({
				title:"",
				value:""
			})
		}
	}

	$scope.saveChanges = function(item_changed, homeworks){
		if(item_changed.value)
			http().putJson("/homeworks/" + $rootScope.notebook._id + "/entries", homeworks)
	}

	//Remove image resizing
	if(template.contains('notebookView', 'dayviewer')){
		$scope.disableResizableElement = true
	}

    $scope.setEditorBlur = function(index, homework, homeworks){
        $('editor div[contenteditable]').eq(index).on('blur', function(){
            $scope.saveChanges(homework, homeworks)
        })
    }

}
