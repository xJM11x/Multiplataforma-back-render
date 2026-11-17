const normalizePagination = ({ page = 1, itemsPerPage = 10 } = {}) => {
    const normalizedPage = Math.max(1, parseInt(page, 10) || 1);
    const normalizedItemsPerPage = Math.min(
        100,
        Math.max(1, parseInt(itemsPerPage, 10) || 10)
    );

    return {
        page: normalizedPage,
        itemsPerPage: normalizedItemsPerPage,
        offset: (normalizedPage - 1) * normalizedItemsPerPage
    };
};

const paginateQuery = async ({
    pool,
    query,
    countQuery,
    values = [],
    page = 1,
    itemsPerPage = 10
}) => {
    let offset;
    ({ page, itemsPerPage, offset } = normalizePagination({
        page,
        itemsPerPage
    }));

    // Agregar LIMIT y OFFSET a los parámetros existentes
    const limitIndex = values.length + 1;
    const offsetIndex = values.length + 2;

    const dataQuery = `
        ${query}
        LIMIT $${limitIndex}
        OFFSET $${offsetIndex}
    `;

    // Ejecutar ambas consultas
    const [dataResult, countResult] = await Promise.all([
        pool.query(dataQuery, [
            ...values,
            itemsPerPage,
            offset
        ]),
        pool.query(countQuery, values)
    ]);

    const totalItems = Number(
        countResult.rows[0]?.total_items ?? 0
    );

    return {
        success: true,
        data: dataResult.rows,
        page,
        itemsPerPage,
        totalItems,
        totalPages: Math.ceil(totalItems / itemsPerPage),
        hasNextPage: page < Math.ceil(totalItems / itemsPerPage),
        hasPreviousPage: page > 1        
    };
};

module.exports = {
    normalizePagination,
    paginateQuery
};