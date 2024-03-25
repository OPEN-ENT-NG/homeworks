package fr.wseduc.homeworks;

import io.vertx.core.Promise;
import org.entcore.common.http.BaseServer;
import org.entcore.common.http.filter.ShareAndOwner;
import org.entcore.common.mongodb.MongoDbConf;
import org.entcore.common.service.impl.MongoDbRepositoryEvents;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;

import fr.wseduc.homeworks.controllers.HomeworksController;

public class Homeworks extends BaseServer {

	public final static String HOMEWORKS_COLLECTION = "homeworks";

	@Override
	public void start(Promise<Void> startPromise) throws Exception {
		super.start(startPromise);
		addController(new HomeworksController(HOMEWORKS_COLLECTION));
		MongoDbConf.getInstance().setCollection(HOMEWORKS_COLLECTION);
		setDefaultResourceFilter(new ShareAndOwner());
		setRepositoryEvents(new MongoDbRepositoryEvents(vertx));
		startPromise.tryComplete();
	}

}
