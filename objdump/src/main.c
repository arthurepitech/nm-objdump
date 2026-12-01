/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** my_objdump entry point
*/

#include <stdlib.h>
#include "my_objdump.h"

static int run(const objdump_options_t *options)
{
    int status = 0;

    if (options->file_count == 0)
        return objdump_path("a.out", options);
    for (int i = 0; i < options->file_count; i++)
        if (objdump_path(options->files[i], options) != 0)
            status = EXIT_ERROR;
    return status;
}

int main(int argc, char **argv)
{
    objdump_options_t options = {false, false, NULL, 0};
    options_status_t parsed = parse_options(argc, argv, &options);
    int status = 0;

    if (parsed == OPTIONS_HELP)
        print_usage(stdout);
    else if (parsed == OPTIONS_ERROR)
        status = EXIT_ERROR;
    else
        status = run(&options);
    free(options.files);
    return status;
}
