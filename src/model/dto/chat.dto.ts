import { body } from 'express-validator';

export const ragChatValidation = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ max: 4000 })
    .withMessage('Message is too long'),

  body('document_id')
    .optional({ values: 'null' })
    .custom((value) => value === null || value === undefined || String(value).trim().length > 0)
    .withMessage('document_id must be valid when provided'),
];

export const ragRetrieveValidation = [
  ...ragChatValidation,
  body('top_k')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('top_k must be between 1 and 20'),
];