import express from 'express';
import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Participant from '../models/Participant.js';
import {
  validateCursorQuery,
  validateObjectIdParam,
  validateOffsetQuery,
} from '../middleware/validateQuery.js';

const router = express.Router();

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

async function ensureEventExists(eventId) {
  const exists = await Event.exists({ _id: eventId });
  return Boolean(exists);
}

router.get(
  '/:eventId',
  validateObjectIdParam('eventId'),
  validateOffsetQuery({ allowedSortFields: ['createdAt', 'fullName'], defaultSort: 'createdAt' }),
  asyncHandler(async (req, res) => {
    const { eventId } = req.params;
    const { page, limit, sort, order } = req.validatedOffset;
    const direction = order === 'asc' ? 1 : -1;
    const skip = (page - 1) * limit;

    const eventExists = await ensureEventExists(eventId);
    if (!eventExists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const filter = { eventId };
    const [total, items] = await Promise.all([
      Participant.countDocuments(filter),
      Participant.find(filter)
        .sort({ [sort]: direction, _id: direction })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return res.json({
      page,
      limit,
      total,
      totalPages,
      sort,
      order,
      items,
    });
  })
);

router.get(
  '/:eventId/cursor',
  validateObjectIdParam('eventId'),
  validateCursorQuery({ allowedSortFields: ['createdAt', 'fullName'], defaultSort: 'createdAt' }),
  asyncHandler(async (req, res) => {
    const { eventId } = req.params;
    const { limit, order, cursor } = req.validatedCursor;
    const direction = order === 'asc' ? 1 : -1;

    const eventExists = await ensureEventExists(eventId);
    if (!eventExists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const filter = { eventId };
    if (cursor) {
      filter._id = { [order === 'asc' ? '$gt' : '$lt']: new mongoose.Types.ObjectId(cursor) };
    }

    const items = await Participant.find(filter)
      .sort({ _id: direction })
      .limit(limit + 1);

    const hasMore = items.length > limit;
    const paginatedItems = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore ? String(paginatedItems[paginatedItems.length - 1]._id) : null;

    return res.json({
      limit,
      nextCursor,
      items: paginatedItems,
    });
  })
);

export default router;
