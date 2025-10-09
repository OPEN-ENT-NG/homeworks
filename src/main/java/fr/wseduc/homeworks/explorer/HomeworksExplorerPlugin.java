package fr.wseduc.homeworks.explorer;

import fr.wseduc.homeworks.Homeworks;
import fr.wseduc.mongodb.MongoDb;
import fr.wseduc.webutils.security.SecuredAction;
import io.vertx.core.Future;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import io.vertx.ext.mongo.MongoClient;
import org.entcore.common.explorer.ExplorerMessage;
import org.entcore.common.explorer.ExplorerPluginFactory;
import org.entcore.common.explorer.IExplorerPlugin;
import org.entcore.common.explorer.IExplorerPluginCommunication;
import org.entcore.common.explorer.impl.ExplorerPluginResourceMongo;
import org.entcore.common.explorer.impl.ExplorerSubResource;
import org.entcore.common.share.ShareModel;
import org.entcore.common.share.ShareService;
import org.entcore.common.user.UserInfos;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class HomeworksExplorerPlugin extends ExplorerPluginResourceMongo {
    public static final String APPLICATION = Homeworks.APPLICATION;
    public static final String TYPE = Homeworks.TYPE;
    public static final String COLLECTION = Homeworks.HOMEWORKS_COLLECTION;

    private final Map<String, SecuredAction> securedActions;
    private final MongoClient mongoClient;
    private ShareService shareService;

    public static HomeworksExplorerPlugin create(final Map<String, SecuredAction> securedActions) throws Exception  {
        // Create the explorer plugin using mongo
        final IExplorerPlugin plugin = ExplorerPluginFactory.createMongoPlugin((params)->{
            return new HomeworksExplorerPlugin(params.getCommunication(), params.getDb(), securedActions);
        });
        return (HomeworksExplorerPlugin) plugin;
    }

    protected HomeworksExplorerPlugin(final IExplorerPluginCommunication communication, final MongoClient mongoClient, final Map<String, SecuredAction> securedActions) {
        super(communication, mongoClient);
        // Set the mongo client
        this.mongoClient = mongoClient;
        // Set the secured actions
        this.securedActions = securedActions;
    }

    public MongoClient getMongoClient() {return mongoClient;}

    public ShareService createShareService(final Map<String, List<String>> groupedActions) {
        this.shareService = createMongoShareService(Homeworks.HOMEWORKS_COLLECTION, securedActions, groupedActions);
        return this.shareService;
    }

    @Override
    protected Optional<ShareService> getShareService() {
        return Optional.ofNullable(shareService);
    }

    @Override
    protected String getApplication() { return APPLICATION; }

    @Override
    protected String getResourceType() { return TYPE; }

    @Override
    protected Future<ExplorerMessage> doToMessage(final ExplorerMessage message, final JsonObject source) {
        // Get the creator id
        final Optional<String> creatorId = getCreatorForModel(source).map(e -> e.getUserId());
        // Set the name
        message.withName(source.getString("title", ""));
        // Homeworks does not have content
        message.withContent(source.getString("description", ""), ExplorerMessage.ExplorerContentType.Text);
        // Homeworks are not public
        message.withPublic(false);
        // Set the trashed status
        final Object trashedValue = source.getValue("trashed", false);
        if (trashedValue instanceof Boolean) {
            message.withTrashed((Boolean) trashedValue);
        } else if (trashedValue instanceof Number) {
            message.withTrashed(((Number) trashedValue).intValue() > 0);
        }
        // "shared" only has meaning if it was explicitly set, otherwise it will reset the resources' shares
        if(source.containsKey("shared")) {
            // Create the normalized share model
            final ShareModel shareModel = new ShareModel(source.getJsonArray("shared", new JsonArray()), securedActions, creatorId);
            message.withShared(shareModel);
        }
        // Homeworks does not have a thumbnail
        message.withThumbnail(source.getString("thumbnail", ""));
        // Homeworks does not have a description
        message.withDescription(source.getString("description", ""));
        // Set the updated date
        final Object modified = source.getValue("modified");
        if(modified != null && modified instanceof JsonObject){
            message.withUpdatedAt(MongoDb.parseIsoDate((JsonObject) modified));
        }
        return Future.succeededFuture(message);
    }

    @Override
    public Map<String, SecuredAction> getSecuredActions() {
        return securedActions;
    }

    @Override
    protected String getCollectionName() { return COLLECTION; }

    @Override
    protected List<ExplorerSubResource> getSubResourcesPlugin() {
        return Collections.EMPTY_LIST;
    }

    @Override
    public Optional<UserInfos> getCreatorForModel(final JsonObject json) {
        // If the owner is not present or does not have a userId, return empty
        if(!json.containsKey("owner") || !json.getJsonObject("owner").containsKey("userId")){
            return Optional.empty();
        }
        // Get the owner
        final JsonObject owner = json.getJsonObject("owner");
        // Create the user infos
        final UserInfos user = new UserInfos();
        // Set the user id
        user.setUserId( owner.getString("userId"));
        // Set the username
        user.setUsername(owner.getString("displayName"));
        return Optional.ofNullable(user);
    }

    @Override
    protected String getCreatedAtColumn() {
        return "created";
    }

    @Override
    protected void setCreatorForModel(final UserInfos user, final JsonObject json) {
        final JsonObject author = new JsonObject();
        author.put("userId", user.getUserId());
        author.put("displayName", user.getUsername());
        json.put("owner", author);
    }
}
