# Contributing to Echo

Thank you for your interest in contributing to Echo! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

We are committed to providing a welcoming and inclusive environment. Please be respectful and considerate in all interactions.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/echo.git
   cd echo
   ```
3. **Add the upstream repository**:
   ```bash
   git remote add upstream https://github.com/GovardhaneNitin/echo.git
   ```
4. **Install dependencies**:
   ```bash
   npm install
   ```
5. **Create a `.env` file** with required environment variables (see README.md)

## Development Workflow

### Setting Up Your Development Environment

1. Ensure you have Node.js 20.x or higher installed
2. Set up your environment variables in `.env`
3. Run the development server:
   ```bash
   npm run dev
   ```

### Making Changes

1. **Create a new branch** for your feature or bug fix:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

2. **Make your changes** following our coding standards

3. **Test your changes** thoroughly:
   ```bash
   npm run check  # TypeScript type checking
   npm run dev    # Manual testing
   ```

4. **Commit your changes** with clear, descriptive messages

5. **Keep your branch up to date** with upstream:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Enable strict mode and fix all type errors
- Prefer interfaces over types for object definitions
- Use meaningful variable and function names
- Add JSDoc comments for complex functions

### React Components

- Use functional components with hooks
- Keep components small and focused
- Use TypeScript for props definitions
- Follow the existing component structure in `client/src/components/`

### Styling

- Use Tailwind CSS utility classes
- Follow the existing theme variables for consistency
- Use shadcn/ui components when possible
- Ensure dark mode compatibility

### Code Formatting

- Use consistent indentation (2 spaces)
- Follow the existing code style in the repository
- Keep lines reasonably short (< 100 characters when practical)

## Commit Guidelines

### Commit Message Format

```
<type>: <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples

```
feat: add file attachment preview in chat

- Add thumbnail preview for uploaded images
- Support multiple file types
- Update chat-input component

Closes #123
```

```
fix: resolve Gemini API timeout issue

- Increase timeout from 30s to 60s
- Add retry logic for failed requests
- Improve error handling

Fixes #456
```

## Pull Request Process

1. **Update your branch** with the latest changes from upstream:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Push your changes** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

3. **Create a Pull Request** on GitHub:
   - Provide a clear title and description
   - Reference any related issues
   - Add screenshots for UI changes
   - Ensure all checks pass

4. **Respond to review feedback**:
   - Address reviewer comments
   - Push additional commits as needed
   - Request re-review when ready

5. **Merge**:
   - Once approved, a maintainer will merge your PR
   - Delete your feature branch after merge

## Testing

### Manual Testing

- Test all changed functionality in both light and dark modes
- Verify the AI assistant responses work correctly
- Test file upload and email generation features
- Check responsive design on different screen sizes

### Type Checking

```bash
npm run check
```

Always run type checking before submitting a PR.

## Documentation

- Update README.md if you add new features or change setup steps
- Add JSDoc comments for complex functions
- Update this CONTRIBUTING.md if you change development processes
- Keep code comments concise and meaningful

## Questions?

If you have questions about contributing, feel free to:
- Open an issue on GitHub
- Ask in your Pull Request
- Review existing PRs and issues for examples

Thank you for contributing to Echo! 🎉
