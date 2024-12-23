import { ng, notify, template } from 'entcore';
import { Notebook, NotebookCollection } from '../model';
//Types
interface FolderControllerScope {
	select: { all: boolean }
	ordering: string;
	template: typeof template
	lightboxes: { share: boolean }
	notebook: {
		current: Notebook,
		list: typeof NotebookCollection
	}
	isSharedFolder(): boolean
	isMineFolder(): boolean
	isTrashFolder(): boolean;
	isNotebookListEmpty(): boolean;
	filterNotebooks(item: Notebook): boolean
	listShared(): void
	listMine(): void
	closeInfos(): void
	shareNotebook(): void
	removeIcon(): void
	refreshIcons(): void
	listDeleted(): void
	orderBy(order: string): void
	restoreSelection(): void
	removeSelection(): void
	saveInfos(): Promise<void>
	editInfos(): void;
	switchAll(): void
	newNotebook(): void
	shouldDisplayList(): boolean
	openNotebook(notebook: Notebook): void
	redirect(path: string): void
	$apply: any
}
type FolderType = "mine" | "shared" | "trash";
//===Controller
export let folderController = ng.controller('FolderController', ['$scope', 'model', '$location', '$rootScope', ($scope: FolderControllerScope, model, $location, $rootScope) => {
	template.open('library/list', 'library/icons-list');
	template.open('library/toaster', 'library/toaster');

	$scope.filterNotebooks = {} as any;
	$scope.select = { all: false };
	$scope.ordering = 'title';
	//===Listeners
	$rootScope.$on('createNewNotebook', () => {
		// hack to wait until everything is loaded
		setTimeout(() => {
			$scope.newNotebook();
			$scope.$apply();
		});
    });
	$rootScope.$on('editNotebook', () => {
		// hack to wait until everything is loaded
		setTimeout(() => {
			$scope.editInfos();
			$scope.$apply();
		});
    });
	//===Private methods
	const defaultView = () => {
		if (model.me.workflow.homeworks.create !== true) {
			$scope.listShared();
		}
		else {
			$scope.listMine();
		}
	};

	const refreshListing = async (folder: FolderType = null) => {
		$scope.select.all = false;
		await $scope.notebook.list.sync(true);
		if (typeof folder === "string") {
			$scope.notebook.list.folder = folder;
		}
		if (!template.contains('library/list', 'library/table-list') && !$scope.template.contains('library/list', 'library/icons-list')) {
			template.open('library/list', 'library/icons-list');
		}
		$scope.$apply();
	}
	//===Public methods
	$scope.shouldDisplayList = () => template.contains('library/list', 'library/table-list') || $scope.template.contains('library/list', 'library/icons-list');
	$scope.isMineFolder = () => ($scope.notebook.list.folder as FolderType) == "mine";
	$scope.isSharedFolder = () => ($scope.notebook.list.folder as FolderType) == "shared";
	$scope.isTrashFolder = () => ($scope.notebook.list.folder as FolderType) == "trash";
	$scope.isNotebookListEmpty = function () {
		try {
			const list = $scope.notebook.list.notebooks.all.filter($scope.filterNotebooks);
			return list.length == 0;
		} catch (e) {
			//if any null => empty list
			return true;
		}
	}
	$scope.closeInfos = () => {
		setTimeout(() => {
			window.open("/homeworks?view=home", "_self");
		}, 1000);
	}
	$scope.shareNotebook = () => $scope.lightboxes.share = true;
	$scope.removeIcon = () => $scope.notebook.current.thumbnail = "";

	$scope.refreshIcons = async () => {
		await $scope.notebook.list.unsync();
		await $scope.notebook.list.sync();
		$scope.$apply();
	}

	$scope.listMine = () => {
		$scope.filterNotebooks = (item: Notebook) => item.owner.userId === model.me.userId && !item.trashed;
		refreshListing("mine");
	};

	$scope.listShared = () => {
		$scope.filterNotebooks = (item: Notebook) => item.owner.userId !== model.me.userId && !item.trashed;
		refreshListing("shared");
	};

	$scope.listDeleted = () => {
		$scope.filterNotebooks = ((item: Notebook) => item.trashed) as any;
		refreshListing("trash");
	}

	$scope.switchAll = () => {
		if ($scope.select.all) {
			$scope.notebook.list.notebooks.all
				.filter($scope.filterNotebooks)
				.filter(item => item.myRights.manager !== undefined)
				.forEach(item => item.selected = true);
		}
		else {
			$scope.notebook.list.deselectAll()
		}
	}

	$scope.orderBy = (what) => {
		$scope.ordering = ($scope.ordering === what ? '-' + what : what);
	}

	$scope.openNotebook = (notebook) => {
		$scope.notebook.current = notebook;
		notebook.get().then(res => {
			template.open('main', 'notebook');
			$scope.$apply();
		}).catch(err => notify.error('homeworks.error'));
	};

	$scope.redirect = (path) => {
		$location.path(path);
	};

	$scope.newNotebook = () => {
		$scope.notebook.current = new Notebook();
		$scope.notebook.list.notebooks.deselectAll();
		$scope.select.all = false;
		template.open('library/list', 'library/notebook-infos');
	};

	$scope.editInfos = () => {
		$scope.notebook.current = $scope.notebook.list.notebooks.selected[0];
		template.open('library/list', 'library/notebook-infos');
	};

	$scope.saveInfos = (): Promise<void> => {
		if (!$scope.notebook.current.title) {
			notify.error('homeworks.title.missing');
			return Promise.reject(null);
		}

		const promise = $scope.notebook.current.save();
		
		return promise.then(function() { 
			setTimeout(() => {
				window.open("/homeworks?view=home", "_self");
			}, 1000);
		});
	}

	$scope.removeSelection = async () => {
		await $scope.notebook.list.remove();
		refreshListing(null);
		$scope.$apply();
	}

	$scope.restoreSelection = async () => {
		await $scope.notebook.list.restore();
		$scope.listDeleted();
		$scope.$apply();
	}

	defaultView();
}])