import { ng } from 'entcore';
import { moment } from 'entcore/libs/moment/moment';
import { Notebook } from '../model';

export let weekController = ng.controller('WeekController', ['$scope', ($scope) => {
	$scope.getFormattedFirstOfWeek = dt => moment(dt).startOf('week').format('Do MMMM');
	$scope.getFormattedLastOfWeek = dt => moment(dt).endOf('week').format('Do MMMM');

	$scope.display.background = "white";

	$scope.previousWeek = function(){
		$scope.display.pickedDayOfWeek = moment($scope.display.pickedDayOfWeek).startOf('week').weekday(-7);
	};

	$scope.nextWeek = function(){
		$scope.display.pickedDayOfWeek = moment($scope.display.pickedDayOfWeek).startOf('week').weekday(7);
	};

	$scope.filterHomeworks = function(item){
		return item.entries.length > 0 && 
		moment(item.date) >= moment($scope.display.pickedDayOfWeek).startOf('week') && 
		moment(item.date) <= moment($scope.display.pickedDayOfWeek).endOf('week');
	};

	$scope.viewDay = function(day_nb){
		$scope.display.pickedDay = moment($scope.display.pickedDayOfWeek).startOf('day').weekday(day_nb);

        const notebook = $scope.notebook.current as Notebook;
		$scope.notebook.day = notebook.findDay($scope.display.pickedDay);
		if(notebook.myRights.contrib){
            $scope.template.open('notebook/main', 'notebook/dayeditor');
        }
		else{
            $scope.template.open('notebook/main', 'notebook/dayviewer');
        }
	};
}])