function toClientShape(document, plain) {
  const { _id, __v, passwordHash, owner, checkingUntil, ...fields } = plain;
  return { id: String(_id), ...fields };
}

export const schemaOptions = {
  timestamps: true,
  toJSON: { transform: toClientShape },
};
