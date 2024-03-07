/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** test_symbol_prefix_rank
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include "../include/my_nm.h"

Test(symbol_prefix_rank, upper_case) {
    cr_assert_eq(symbol_prefix_rank("Example"), 1,
        "Expected rank 1 for symbol names starting with an uppercase letter.");
}

Test(symbol_prefix_rank, underscore) {
    cr_assert_eq(symbol_prefix_rank("_example"), 2,
        "Expected rank 2 for symbol names starting with a single underscore.");
}

Test(symbol_prefix_rank, double_underscore) {
    cr_assert_eq(symbol_prefix_rank("__example"), 3,
        "Expected rank 3 for symbol names starting with double underscores.");
}

Test(symbol_prefix_rank, lowercase) {
    cr_assert_eq(symbol_prefix_rank("example"), 4,
        "Expected rank 4 for symbol names starting with a lowercase letter or any other character not covered by the specific cases.");
}

Test(symbol_prefix_rank, other_characters) {
    cr_assert_eq(symbol_prefix_rank("9example"), 4,
        "Expected rank 4 for symbol names starting with a character other than uppercase, '_' or '__'.");
}
