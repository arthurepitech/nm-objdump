/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** test_open_file
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include "../include/my_nm.h"

void redirect_all_stdout(void)
{
    cr_redirect_stdout();
    cr_redirect_stderr();
}

Test(open_file, valid_file, .init=redirect_all_stdout)
{
    int fd = open_file("./unit_tests");
    cr_assert_geq(fd, 0, "open_file should return a non-negative file descriptor for an existing file.");
    if (fd >= 0) {
        close(fd);
    }
}

Test(open_file, invalid_file, .init=redirect_all_stdout)
{
    int fd = open_file("surely_this_file_does_not_exist.txt");
    cr_assert_eq(fd, -1, "open_file should return -1 for a non-existent file path.");
}
