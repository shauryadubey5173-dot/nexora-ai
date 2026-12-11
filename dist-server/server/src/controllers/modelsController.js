import { getFreeModels } from '../services/openRouterService.js';
export async function listFreeModels(req, res, next) {
    try {
        const forceRefresh = req.query.refresh === 'true';
        const { models, cachedAt, fromCache } = await getFreeModels({ forceRefresh });
        res.json({
            models,
            count: models.length,
            cachedAt,
            fromCache,
        });
    }
    catch (err) {
        next(err);
    }
}
