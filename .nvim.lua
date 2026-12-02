-- Project-local Neovim config. Neovim runs it when 'exrc' is on
-- (`vim.o.exrc = true`) and you have approved this exact file with `:trust`.
--
-- On save of a post, stamps `updated: YYYY-MM-DD` into its frontmatter, which
-- becomes the post's `dateModified`, `article:modified_time` and sitemap
-- `lastmod`. It leaves the file alone when:
--   - the buffer has no unsaved changes (`:w` on a clean buffer)
--   - the post is a draft (`published: false`)
--   - the post was published today (it is not a revision yet)
--   - `updated:` already says today
--   - `vim.b.skip_updated` is set, for a typo fix you don't want to count:
--       :let b:skip_updated = 1 | write | unlet b:skip_updated

local root = vim.fs.root(vim.fn.getcwd(), '.nvim.lua') or vim.fn.getcwd()
local group = vim.api.nvim_create_augroup('gabri.me/updated', {clear = true})

local function stamp_updated(buf)
	if not vim.bo[buf].modified or vim.b[buf].skip_updated then
		return
	end

	local lines = vim.api.nvim_buf_get_lines(buf, 0, -1, false)
	if lines[1] ~= '---' then
		return
	end

	local date_row, updated_row, date
	for row = 2, #lines do
		local line = lines[row]
		if line == '---' then
			break
		elseif line:match('^published:%s*false') then
			return
		elseif line:match('^date:') then
			date_row = row
			date = line:match('(%d%d%d%d%-%d%d%-%d%d)')
		elseif line:match('^updated:') then
			updated_row = row
		end
	end

	local today = os.date('%Y-%m-%d')
	if not date_row or date == today then
		return
	end

	local stamp = 'updated: ' .. today
	-- Rows are 1-based here and 0-based in the API; fold the edit into the
	-- user's last change so a single `u` undoes both
	pcall(vim.cmd.undojoin)
	if not updated_row then
		vim.api.nvim_buf_set_lines(buf, date_row, date_row, false, {stamp})
	elseif lines[updated_row] ~= stamp then
		vim.api.nvim_buf_set_lines(buf, updated_row - 1, updated_row, false, {stamp})
	end
end

vim.api.nvim_create_autocmd('BufWritePre', {
	group = group,
	pattern = root .. '/src/_content/*/*/post.mdx',
	desc = 'Stamp `updated:` into a revised post',
	callback = function(args)
		stamp_updated(args.buf)
	end,
})
