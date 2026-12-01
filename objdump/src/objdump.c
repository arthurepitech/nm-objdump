/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Runs objdump on a file, an archive member or a whole archive
*/

#include "archive.h"
#include "file_buffer.h"
#include "my_objdump.h"

static int objdump_elf(const char *name, const uint8_t *data, size_t size,
    const objdump_options_t *options)
{
    elf_file_t elf;

    if (!elf_open(&elf, data, size)) {
        fprintf(stderr, "my_objdump: %s: file format not recognized\n", name);
        return EXIT_ERROR;
    }
    printf("\n%s:     file format %s\n", name, format_name(&elf));
    if (options->file_headers)
        print_file_header(&elf);
    if (options->full_contents) {
        if (!options->file_headers)
            printf("\n");
        print_section_contents(&elf);
    }
    return 0;
}

static int objdump_archive(const char *path, const uint8_t *data,
    size_t size, const objdump_options_t *options)
{
    archive_t archive;
    archive_member_t member;
    archive_step_t step = ARCHIVE_MEMBER;
    int status = 0;

    printf("In archive %s:\n", path);
    archive_open(&archive, data, size);
    step = archive_next(&archive, &member);
    while (step == ARCHIVE_MEMBER) {
        if (objdump_elf(member.name, member.data, member.size, options) != 0)
            status = EXIT_ERROR;
        step = archive_next(&archive, &member);
    }
    if (step == ARCHIVE_MALFORMED) {
        fprintf(stderr, "my_objdump: %s: malformed archive\n", path);
        status = EXIT_ERROR;
    }
    return status;
}

int objdump_path(const char *path, const objdump_options_t *options)
{
    file_buffer_t buffer;
    load_status_t loaded = file_buffer_load(path, &buffer);
    int status = 0;

    if (loaded != LOAD_OK) {
        report_load_error("my_objdump", path, loaded);
        return EXIT_ERROR;
    }
    status = objdump_buffer(path, buffer.data, buffer.size, options);
    file_buffer_free(&buffer);
    return status;
}

/* An archive or a single ELF file, already in memory. */
int objdump_buffer(const char *name, const uint8_t *data, size_t size,
    const objdump_options_t *options)
{
    if (is_archive(data, size))
        return objdump_archive(name, data, size, options);
    return objdump_elf(name, data, size, options);
}
