---
name: tdd
description: "Test-driven development workflow. Enforces strict RED-GREEN-REFACTOR discipline. Use when writing new features, fixing bugs, or when tests need to be written first. Triggers on: write tests, TDD, test coverage, how to test, unit test, test first."
user-invocable: true
---

# Test-Driven Development

Enforce strict RED-GREEN-REFACTOR discipline for every code change.

## The TDD Cycle

### RED — Write a Failing Test

1. **Think about behavior**, not implementation
   - What should this function/endpoint/component do?
   - What inputs does it take? What output is expected?
   - What edge cases exist?

2. **Write the test**
   ```
   test("should [expected behavior] when [condition]", () => {
     // Arrange — set up preconditions
     // Act — call the function/endpoint
     // Assert — verify the result
   });
   ```

3. **Run the test — it MUST fail**
   - If it passes, either the feature already exists or the test is wrong
   - The failure message should be meaningful (not import error or syntax error)
   - A good failure: `Expected 42 but received undefined`
   - A bad failure: `Cannot find module './calculator'`

### GREEN — Make It Pass

1. Write the **minimum code** to make the test pass
2. No extra features, no premature optimization, no "while I'm here" changes
3. It's okay if the code is ugly — you'll clean it up in REFACTOR
4. Run the test — it MUST pass
5. Run the **full test suite** — no regressions allowed

### REFACTOR — Improve the Code

1. Now improve code quality:
   - Extract duplicated code
   - Improve naming
   - Simplify complex logic
   - Remove dead code
2. Run tests after **every change** — if tests break, undo and try again
3. Stop when the code is clean, readable, and well-structured

## Test Quality Checklist

- [ ] Test name describes the behavior, not the implementation
- [ ] One logical assertion per test (multiple `expect` calls are fine if they verify one behavior)
- [ ] Tests are independent — no shared mutable state, no ordering dependency
- [ ] Arrange-Act-Assert structure is clear
- [ ] Edge cases covered: null, empty, boundary values, error conditions
- [ ] No implementation details leaked into tests (don't test private methods)

## Language-Specific Patterns

### Python (pytest)
```python
def test_calculate_total_applies_discount_for_bulk_orders():
    # Arrange
    items = [Item(price=100)] * 10
    # Act
    total = calculate_total(items)
    # Assert
    assert total == 900  # 10% bulk discount
```

### TypeScript (vitest/jest)
```typescript
it('applies discount for bulk orders', () => {
  // Arrange
  const items = Array(10).fill({ price: 100 });
  // Act
  const total = calculateTotal(items);
  // Assert
  expect(total).toBe(900);
});
```

### Go
```go
func TestCalculateTotal_BulkDiscount(t *testing.T) {
    // Arrange
    items := make([]Item, 10)
    for i := range items { items[i] = Item{Price: 100} }
    // Act
    total := CalculateTotal(items)
    // Assert
    if total != 900 { t.Errorf("got %d, want 900", total) }
}
```

## Coverage Targets

| Metric | Minimum | Target |
|--------|---------|--------|
| Line coverage | 80% | 90% |
| Branch coverage | 70% | 80% |
| Function coverage | 80% | 95% |

## When Tests Fail

1. **Read the error message carefully** — it usually tells you exactly what's wrong
2. **Fix the implementation**, not the test (unless the test has a bug)
3. If a test is genuinely wrong, explain why before changing it
4. Never delete a failing test without understanding why it fails

## Anti-Patterns to Avoid

- **Testing implementation details** — test behavior, not internal structure
- **Brittle tests** — don't assert on exact error messages or log output
- **Test interdependence** — each test must work in isolation
- **Excessive mocking** — if you're mocking everything, you're testing nothing
- **No assertions** — a test without assertions is not a test
- **Testing the framework** — don't test that React renders or Express routes
