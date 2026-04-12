const express = require('express');
const authMiddleware = require('../middlewares/auth');
const {
  createTag,
  getTags,
  getTagById,
  updateTag,
  deleteTag,
} = require('../controllers/tagController');

const router = express.Router();

router.use(authMiddleware);

router.post('/', createTag);
router.get('/', getTags);
router.get('/:id', getTagById);
router.put('/:id', updateTag);
router.delete('/:id', deleteTag);

module.exports = router;
