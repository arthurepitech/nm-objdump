/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Helpers shared by the unit tests
*/

#ifndef TEST_FIXTURES_H_
    #define TEST_FIXTURES_H_

    #include <criterion/criterion.h>
    #include <criterion/redirect.h>
    #include "file_buffer.h"

    #define FIXTURE(name) ("tests/fixtures/bin/" name)

static inline file_buffer_t load_fixture(const char *path)
{
    file_buffer_t buffer;

    cr_assert_eq(file_buffer_load(path, &buffer), LOAD_OK, "%s", path);
    return buffer;
}

#endif /* !TEST_FIXTURES_H_ */
