package fr.wseduc.homeworks;

import org.entcore.common.http.BaseServer;
import org.entcore.common.http.filter.ShareAndOwner;
import org.entcore.common.mongodb.MongoDbConf;

import fr.wseduc.homeworks.controllers.HomeworksController;

public class Homeworks extends BaseServer {

	/*
	@Override
	public void start() {
		super.start();

		HomeworksController controller = new HomeworksController(vertx, container, rm, securedActions);
		controller.get("", "view");
		controller.get("/create", "createView");

		SecurityHandler.addFilter(
				new ActionFilter(controller.securedUriBinding(), container.config(), vertx)
		);
	}
	*/
	
	public final static String HOMEWORKS_COLLECTION = "homeworks";
	
	@Override
	public void start() {
		super.start();
		addController(new HomeworksController(HOMEWORKS_COLLECTION));
		MongoDbConf.getInstance().setCollection(HOMEWORKS_COLLECTION);
		setDefaultResourceFilter(new ShareAndOwner());
	}

}
