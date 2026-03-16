import express from 'express';
import mongoose from 'mongoose';
import Event from '../models/Event.js';
import { validateCursorQuery, validateOffsetQuery } from '../middleware/validateQuery.js';

const router = express.Router();

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

router.get(
  '/',
  validateOffsetQuery({ allowedSortFields: ['date', 'title'], defaultSort: 'date' }),
  asyncHandler(async (req, res) => {
    const { page, limit, sort, order } = req.validatedOffset;
    const direction = order === 'asc' ? 1 : -1;
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      Event.countDocuments(),
      Event.find()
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
  '/cursor',
  validateCursorQuery({ allowedSortFields: ['date', 'title'], defaultSort: 'date' }),
  asyncHandler(async (req, res) => {
    const { limit, order, cursor } = req.validatedCursor;
    const direction = order === 'asc' ? 1 : -1;
    const filter = {};

    if (cursor) {
      filter._id = { [order === 'asc' ? '$gt' : '$lt']: new mongoose.Types.ObjectId(cursor) };
    }

    const items = await Event.find(filter)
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
