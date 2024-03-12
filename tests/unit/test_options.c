/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Unit tests of the my_objdump command line
*/

#include <stdlib.h>
#include "my_objdump.h"
#include "fixtures.h"

static options_status_t parse(int argc, char **argv,
    objdump_options_t *options)
{
    *options = (objdump_options_t){false, false, NULL, 0};
    return parse_options(argc, argv, options);
}

Test(parse_options, groups_short_options_and_keeps_files)
{
    char *argv[] = {"my_objdump", "-sf", "a", "b", NULL};
    objdump_options_t options;

    cr_assert_eq(parse(4, argv, &options), OPTIONS_RUN);
    cr_assert(options.file_headers);
    cr_assert(options.full_contents);
    cr_assert_eq(options.file_count, 2);
    cr_assert_str_eq(options.files[1], "b");
    free(options.files);
}

Test(parse_options, accepts_long_options)
{
    char *argv[] = {"my_objdump", "--full-contents", "hello", NULL};
    objdump_options_t options;

    cr_assert_eq(parse(3, argv, &options), OPTIONS_RUN);
    cr_assert(options.full_contents);
    cr_assert_not(options.file_headers);
    free(options.files);
}

Test(parse_options, needs_at_least_one_switch, .init = cr_redirect_stderr)
{
    char *argv[] = {"my_objdump", "hello", NULL};
    objdump_options_t options;

    cr_assert_eq(parse(2, argv, &options), OPTIONS_ERROR);
    free(options.files);
}

Test(parse_options, refuses_unknown_options, .init = cr_redirect_stderr)
{
    char *argv[] = {"my_objdump", "-fx", "hello", NULL};
    char *long_argv[] = {"my_objdump", "--disassemble", NULL};
    objdump_options_t options;

    cr_assert_eq(parse(3, argv, &options), OPTIONS_ERROR);
    free(options.files);
    cr_assert_eq(parse(2, long_argv, &options), OPTIONS_ERROR);
    free(options.files);
}

Test(parse_options, shows_help)
{
    char *argv[] = {"my_objdump", "-h", NULL};
    objdump_options_t options;

    cr_assert_eq(parse(2, argv, &options), OPTIONS_HELP);
    free(options.files);
}
