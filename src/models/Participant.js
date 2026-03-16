import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const participantSchema = new Schema(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    birthDate: {
      type: Date,
      required: true,
    },
    source: {
      type: String,
      enum: ['Instagram', 'Friends', 'Ads', 'Other'],
      required: true,
      default: 'Other',
    },
  },
  {
    timestamps: true,
  }
);

participantSchema.index({ eventId: 1 });
participantSchema.index({ email: 1 });

const Participant = model('Participant', participantSchema);

export default Participant;
