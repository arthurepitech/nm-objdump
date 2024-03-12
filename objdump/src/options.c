/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Command line: -f, -s, their long forms, and the files
*/

#include <stdlib.h>
#include <string.h>
#include "my_objdump.h"

void print_usage(FILE *stream)
{
    fprintf(stream, "Usage: my_objdump <option(s)> <file(s)>\n"
        " Display information from ELF object files and static libraries.\n"
        " At least one of the following switches must be given:\n"
        "  -f, --file-headers       Display the contents of the overall "
        "file header\n"
        "  -s, --full-contents      Display the full contents of all "
        "sections requested\n"
        "  -h, --help               Display this information\n");
}

/* Short options can be grouped, as in -fs. */
static options_status_t short_options(const char *arg,
    objdump_options_t *options)
{
    for (size_t i = 1; arg[i] != '\0'; i++) {
        if (arg[i] == 'f') {
            options->file_headers = true;
        } else if (arg[i] == 's') {
            options->full_contents = true;
        } else if (arg[i] == 'h') {
            return OPTIONS_HELP;
        } else {
            fprintf(stderr, "my_objdump: invalid option -- '%c'\n", arg[i]);
            return OPTIONS_ERROR;
        }
    }
    return OPTIONS_RUN;
}

static options_status_t read_argument(const char *arg,
    objdump_options_t *options)
{
    if (strcmp(arg, "--file-headers") == 0) {
        options->file_headers = true;
        return OPTIONS_RUN;
    }
    if (strcmp(arg, "--full-contents") == 0) {
        options->full_contents = true;
        return OPTIONS_RUN;
    }
    if (strcmp(arg, "--help") == 0)
        return OPTIONS_HELP;
    if (strncmp(arg, "--", 2) == 0) {
        fprintf(stderr, "my_objdump: unrecognized option '%s'\n", arg);
        return OPTIONS_ERROR;
    }
    if (arg[0] == '-' && arg[1] != '\0')
        return short_options(arg, options);
    options->files[options->file_count] = arg;
    options->file_count++;
    return OPTIONS_RUN;
}

options_status_t parse_options(int argc, char **argv,
    objdump_options_t *options)
{
    options_status_t status = OPTIONS_RUN;

    options->files = malloc(sizeof(char *) * (size_t)argc);
    if (options->files == NULL)
        return OPTIONS_ERROR;
    for (int i = 1; i < argc && status == OPTIONS_RUN; i++)
        status = read_argument(argv[i], options);
    if (status == OPTIONS_RUN && !options->file_headers
        && !options->full_contents)
        status = OPTIONS_ERROR;
    if (status == OPTIONS_ERROR)
        print_usage(stderr);
    return status;
}
