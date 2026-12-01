/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** my_nm entry point
*/

#include <stdio.h>
#include <string.h>
#include "my_nm.h"

static void print_usage(FILE *stream)
{
    fprintf(stream, "Usage: my_nm [file...]\n"
        "List the symbols of ELF files and static libraries "
        "(a.out by default).\n");
}

/* my_nm takes file names only: anything that looks like an option is one. */
static int check_arguments(int argc, char **argv)
{
    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "-h") == 0 || strcmp(argv[i], "--help") == 0) {
            print_usage(stdout);
            return 0;
        }
        if (argv[i][0] == '-' && argv[i][1] != '\0') {
            fprintf(stderr, "my_nm: invalid option '%s'\n", argv[i]);
            print_usage(stderr);
            return EXIT_ERROR;
        }
    }
    return -1;
}

int main(int argc, char **argv)
{
    int status = check_arguments(argc, argv);

    if (status >= 0)
        return status;
    if (argc < 2)
        return nm_path("a.out", false);
    status = 0;
    for (int i = 1; i < argc; i++)
        if (nm_path(argv[i], argc > 2) != 0)
            status = EXIT_ERROR;
    return status;
}
