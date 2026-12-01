/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Runs nm on a file, an archive member or a whole archive
*/

#include <stdio.h>
#include <stdlib.h>
#include "archive.h"
#include "file_buffer.h"
#include "my_nm.h"

int nm_elf(const char *name, const uint8_t *data, size_t size)
{
    elf_file_t elf;
    elf_section_t symtab;
    uint32_t index = 0;
    nm_symbol_list_t list = {NULL, 0};

    if (!elf_open(&elf, data, size)) {
        fprintf(stderr, "my_nm: %s: file format not recognized\n", name);
        return EXIT_ERROR;
    }
    if (!elf_find_symtab(&elf, &index) || !elf_section(&elf, index, &symtab)
        || elf_symbol_count(&elf, &symtab) <= 1) {
        fprintf(stderr, "my_nm: %s: no symbols\n", name);
        return 0;
    }
    if (!collect_symbols(&elf, &symtab, &list)) {
        fprintf(stderr, "my_nm: %s: out of memory\n", name);
        return EXIT_ERROR;
    }
    sort_symbols(&list);
    print_symbols(&list, elf.is_64);
    free(list.items);
    return 0;
}

static int nm_archive(const char *path, const uint8_t *data, size_t size)
{
    archive_t archive;
    archive_member_t member;
    archive_step_t step = ARCHIVE_MEMBER;
    int status = 0;

    archive_open(&archive, data, size);
    step = archive_next(&archive, &member);
    while (step == ARCHIVE_MEMBER) {
        printf("\n%s:\n", member.name);
        if (nm_elf(member.name, member.data, member.size) != 0)
            status = EXIT_ERROR;
        step = archive_next(&archive, &member);
    }
    if (step == ARCHIVE_MALFORMED) {
        fprintf(stderr, "my_nm: %s: malformed archive\n", path);
        status = EXIT_ERROR;
    }
    return status;
}

/* An archive or a single ELF file, already in memory. */
int nm_buffer(const char *name, const uint8_t *data, size_t size,
    bool show_name)
{
    if (is_archive(data, size))
        return nm_archive(name, data, size);
    if (show_name)
        printf("\n%s:\n", name);
    return nm_elf(name, data, size);
}

int nm_path(const char *path, bool show_name)
{
    file_buffer_t buffer;
    load_status_t loaded = file_buffer_load(path, &buffer);
    int status = 0;

    if (loaded != LOAD_OK) {
        report_load_error("my_nm", path, loaded);
        return EXIT_ERROR;
    }
    status = nm_buffer(path, buffer.data, buffer.size, show_name);
    file_buffer_free(&buffer);
    return status;
}
